#!/bin/sh
set -eu

if [ -z "${TALENTFIT_LOG_DIR:-}" ]; then
  exec "$@"
fi

umask 022
mkdir -p "$TALENTFIT_LOG_DIR"

capture_stream() (
  stream=$1
  cd "$TALENTFIT_LOG_DIR"

  # mawk needs interactive mode to read from a pipe one line at a time.
  set --
  if awk -W version </dev/null 2>&1 | grep -q '^mawk '; then
    set -- -W interactive
  fi

  if ! LC_ALL=C TZ=UTC0 awk "$@" -v stream="$stream" '
    BEGIN {
      max_bytes = 10 * 1024 * 1024
      files_to_keep = 10
    }

    function remove_old_files(    list_files, old_files) {
      # The current file counts toward the limit, so keep nine older files.
      list_files = "ls -1t " stream "-* | grep -Fxv " log_file
      old_files = list_files " | tail -n +" files_to_keep
      system(old_files " | xargs -r rm -f --")
    }

    function rotate(    create_file) {
      # Give each file a unique name so Logstash can finish reading it.
      if (log_file != "") close(log_file)
      create_file = "mktemp " stream "-XXXXXX"
      if ((create_file | getline log_file) != 1 || close(create_file) != 0) exit 1
      if (system("chmod 0644 " log_file) != 0) exit 1
      file_bytes = 0
      remove_old_files()
    }

    {
      # Keep the same line visible in docker logs.
      print
      fflush()

      entry = strftime("%Y-%m-%dT%H:%M:%SZ") " " $0
      entry_bytes = length(entry) + 1
      if (log_file == "" || file_bytes + entry_bytes > max_bytes) rotate()
      print entry >> log_file
      fflush(log_file)
      file_bytes += entry_bytes
    }
  '; then
    printf 'Could not write %s to the shared log volume. Continuing with Docker logs.\n' "$stream" >&2
    cat
  fi
)

# Connect both streams to their log writers before starting the service.
pipe_dir=$(mktemp -d)
mkfifo "$pipe_dir/stdout" "$pipe_dir/stderr"
capture_stream stdout <"$pipe_dir/stdout" &
stdout_pid=$!
capture_stream stderr <"$pipe_dir/stderr" >&2 &
stderr_pid=$!

exec 3>"$pipe_dir/stdout" 4>"$pipe_dir/stderr"
rm "$pipe_dir/stdout" "$pipe_dir/stderr"
rmdir "$pipe_dir"

setsid "$@" <&0 >&3 2>&4 3>&- 4>&- &
service_pid=$!
exec 3>&- 4>&-

forward_signal() {
  signal_forwarded=1
  kill -s "$1" "$service_pid" 2>/dev/null || :
}

trap 'forward_signal TERM' INT TERM
trap 'forward_signal QUIT' QUIT
trap 'forward_signal HUP' HUP
trap 'forward_signal USR1' USR1

# A forwarded signal can interrupt wait before the service has exited.
while :; do
  signal_forwarded=0
  service_status=0
  wait "$service_pid" || service_status=$?
  [ "$signal_forwarded" -eq 0 ] && break
done

# Close pipes held by leftover children, then let both log writers drain.
kill -s TERM -- "-$service_pid" 2>/dev/null || kill -s TERM "-$service_pid" 2>/dev/null || :
wait "$stdout_pid" "$stderr_pid"
exit "$service_status"
