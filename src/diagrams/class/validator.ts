import type { ClassDiagramNode, ClassRelationEdge, ClassType } from './types';

/**
 * Validates a class diagram for structural consistency
 * Throws an error if validation fails
 */
export function validateClassDiagram(
  nodes: ClassDiagramNode[],
  relations: ClassRelationEdge[]
): void {
  // Validate nodes
  for (const node of nodes) {
    if (!node.id) throw new Error('Node must have an id');
    if (!node.name) throw new Error('Node must have a name');
    
    // Validate type
    const validTypes: ClassType[] = ['class', 'interface', 'abstract', 'enum', 'package'];
    if (!validTypes.includes(node.type)) {
      throw new Error(`Invalid node type: ${node.type}`);
    }

    // Package-specific validation
    if (node.type === 'package') {
      if (node.attributes.length > 0) {
        throw new Error(`Package ${node.name} cannot have attributes`);
      }
      if (node.methods.length > 0) {
        throw new Error(`Package ${node.name} cannot have methods`);
      }
      if (node.literals.length > 0) {
        throw new Error(`Package ${node.name} cannot have literals`);
      }
    }
    // Enum-specific validation
    else if (node.type === 'enum') {
      if (!Array.isArray(node.literals)) {
        throw new Error(`Enum ${node.name} must have literals array`);
      }
    } else {
      // Other types must have attributes and methods
      if (!Array.isArray(node.attributes)) {
        throw new Error(`Node ${node.name} must have attributes array`);
      }
      if (!Array.isArray(node.methods)) {
        throw new Error(`Node ${node.name} must have methods array`);
      }
    }

    // Validate interface-specific rules
    if (node.type === 'interface' && node.attributes.length > 0) {
      throw new Error(`Interface ${node.name} cannot have attributes, only methods`);
    }
  }

  // Validate relations
  const nodeIds = new Set(nodes.map(n => n.id));
  for (const rel of relations) {
    if (!rel.id) throw new Error('Relation must have an id');
    if (!rel.from || !rel.to) throw new Error('Relation must have from and to nodes');
    
    if (!nodeIds.has(rel.from)) {
      throw new Error(`Relation references non-existent node: ${rel.from}`);
    }
    if (!nodeIds.has(rel.to)) {
      throw new Error(`Relation references non-existent node: ${rel.to}`);
    }

    // Validate relation type
    const validTypes = [
      'association',
      'dependency',
      'inheritance',
      'implementation',
      'composition',
      'aggregation'
    ];
    if (!validTypes.includes(rel.type)) {
      throw new Error(`Invalid relation type: ${rel.type}`);
    }

    // Validate inheritance/implementation relationships
    if (rel.type === 'inheritance' || rel.type === 'implementation') {
      const fromNode = nodes.find(n => n.id === rel.from);
      const toNode = nodes.find(n => n.id === rel.to);
      
      // Package cannot participate in inheritance/implementation
      if (fromNode && fromNode.type === 'package') {
        throw new Error(`Package ${fromNode.name} cannot have inheritance or implementation`);
      }
      if (toNode && toNode.type === 'package') {
        throw new Error(`Package cannot be a superclass/interface`);
      }
      
      // Can only inherit from class, interface, abstract (not enum or package)
      if (fromNode && toNode && fromNode.type === 'enum') {
        throw new Error(`Enum ${fromNode.name} cannot have inheritance`);
      }
    }

    // Dependency validation: package cannot be origin but can be target
    if (rel.type === 'dependency') {
      const fromNode = nodes.find(n => n.id === rel.from);
      if (fromNode && fromNode.type === 'package') {
        throw new Error(`Package ${fromNode.name} cannot be the origin of a dependency`);
      }
    }
  }
}
