# for read the cmd line arg 
import argparse
# encoding and decoding the elastic password for basic auth
import base64
# write and read json files
import json
# reade the env and chaneg the file system permissions
import os
# for read config files from the disk 
from pathlib import Path
# for sending the request to elasticsearch 
from urllib.request import Request, urlopen

# any time i want to tell elasticsearch to configure something, i send a PUT request with the configuration as JSON.
def configure(path, payload, method="PUT"):
    credentials = ("elastic:" + os.environ["ELASTIC_PASSWORD"]).encode()
    request = Request(
        "http://elasticsearch:9200/" + path,
        method=method,
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": "Basic " + base64.b64encode(credentials).decode(),
        },
    )
    with urlopen(request, timeout=30) as response:
        response.read()

# Load a JSON configuration file from the  config directory
def load_config(name):
    return json.loads((Path("/config") / name).read_text())


# Only run explicitly with persistent snapshot storage configured
def install_policies():
    repository = load_config("snapshot-repository.json")
    snapshots = load_config("slm-policy.json")
    lifecycle = load_config("ilm-policy.json")
    configure("_snapshot/talentfit", repository)
    configure("_slm/policy/talentfit-daily", snapshots)
    configure("_ilm/policy/talentfit-logs", lifecycle)

# Empty named volumes must be writable by the Alpine database users
def setup():
    for name, uid in (("postgres", 70), ("redis", 999)):
        folder = Path("/logs") / name
        if not any(folder.iterdir()):
            os.chown(folder, uid, 0)

    template = load_config("service-logs-template.json")
    configure("_index_template/service-logs-template", template)
    configure("_security/role/tf_writer", {
        "cluster": ["monitor"],
        "indices": [{
            "names": template["index_patterns"],
            "privileges": ["auto_configure", "index", "create_index", "view_index_metadata"],
        }],
    })
    configure("_security/user/tf_writer", {
        "password": os.environ["TF_WRITER_PASSWORD"], "roles": ["tf_writer"],
    })
    configure("_security/user/kibana_system/_password",
              {"password": os.environ["KIBANA_PASSWORD"]}, "POST")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install-policies", action="store_true",
                        help="Also install snapshot and lifecycle policies")
    args = parser.parse_args()
    setup()
    if args.install_policies:
        install_policies()
