/**
 * Calculate the depth of a node in the hierarchy.
 * Root nodes (no parent): depth = 0
 * Children of root packages: depth = 1
 * Children of depth=1 packages: depth = 2
 * And so on...
 */
export function getNodeDepth(nodeId: string, nodeParent: Map<string, string>): number {
  let depth = 0;
  let current = nodeId;
  while (nodeParent.has(current)) {
    depth++;
    current = nodeParent.get(current)!;
  }
  return depth;
}
