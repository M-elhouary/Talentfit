type Disconnect = () => void;

const connectionsBySession = new Map<string, Set<Disconnect>>();

export function registerSessionConnection(sessionId: string, disconnect: Disconnect): () => void {
  const connections = connectionsBySession.get(sessionId) ?? new Set<Disconnect>();
  connections.add(disconnect);
  connectionsBySession.set(sessionId, connections);

  return () => {
    connections.delete(disconnect);
    if (connections.size === 0) connectionsBySession.delete(sessionId);
  };
}

export function disconnectSessionConnections(sessionIds: readonly string[]): void {
  for (const sessionId of sessionIds) {
    for (const disconnect of connectionsBySession.get(sessionId) ?? []) disconnect();
  }
}

export function getConnectedSessionIds(): string[] {
  return [...connectionsBySession.keys()];
}
