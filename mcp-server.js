import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

/**
 * VBA Model Context Protocol Server
 * Provides automatic documentation generation for VBA modules
 */

// Create the MCP server
const server = new McpServer({
  name: "vba-model-context-protocol",
  version: "1.0.0",
});

// Register the document tool
server.registerTool(
  "document",
  {
    title: "VBA Documentation Generator",
    description: "Generates or updates Markdown documentation for a VBA module",
    inputSchema: {
      type: "object",
      properties: {
        contents: {
          type: "string",
          description: "Raw VBA code content"
        },
        filename: {
          type: "string",
          description: "Optional .bas filename"
        }
      },
      required: ["contents"]
    }
  },
  async ({ contents, filename }) => {
    if (!contents || contents.trim().length === 0) {
      throw new Error("VBA contents cannot be empty");
    }
    
    try {
      // Parse VBA code to extract procedures and module information
      function parseVBACode(contents, filename = 'Unknown') {
        const lines = contents.split(/\r?\n/);
        const procedures = [];
        const moduleInfo = {
          hasOptionExplicit: false,
          declarations: [],
          constants: [],
          imports: []
        };
        
        let currentProc = null;
        let commentBuffer = [];
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();
          
          // Detect Option Explicit
          if (trimmed.toLowerCase() === 'option explicit') {
            moduleInfo.hasOptionExplicit = true;
          }
          
          // Detect constants and declarations
          if (/^(Public|Private|Dim)\s+(Const\s+)?(\w+)/i.test(trimmed)) {
            const match = trimmed.match(/^(Public|Private|Dim)\s+(Const\s+)?(\w+)/i);
            const visibility = match[1];
            const isConstant = !!match[2];
            const name = match[3];
            
            if (isConstant) {
              moduleInfo.constants.push({ name, visibility, line: trimmed });
            } else {
              moduleInfo.declarations.push({ name, visibility, line: trimmed });
            }
          }
          
          // Enhanced procedure detection with parameter parsing
          if (/^(Public|Private)?\s*(Sub|Function)\s+(\w+)\s*(\([^)]*\))?\s*(As\s+\w+)?/i.test(trimmed)) {
            if (currentProc) {
              // Check if procedure seems incomplete
              if (currentProc.body.length === 0 || 
                  currentProc.body.every(line => line.trim() === '' || line.trim().startsWith("'"))) {
                currentProc.isStub = true;
              }
              procedures.push(currentProc);
            }
            
            const match = trimmed.match(/^(Public|Private)?\s*(Sub|Function)\s+(\w+)\s*(\([^)]*\))?\s*(As\s+(\w+))?/i);
            const visibility = match[1] || 'Public';
            const type = match[2];
            const name = match[3];
            const parameters = match[4] || '()';
            const returnType = match[6] || (type.toLowerCase() === 'function' ? 'Variant' : null);
            
            currentProc = {
              name: `${visibility} ${type} ${name}`,
              type: type.toLowerCase(),
              visibility: visibility.toLowerCase(),
              procedureName: name,
              parameters: parseParameters(parameters),
              returnType,
              fullDeclaration: trimmed,
              comments: [...commentBuffer],
              body: [],
              isStub: false
            };
            commentBuffer = [];
          } else if (currentProc && !/^End\s+(Sub|Function)/i.test(trimmed)) {
            // Collect procedure body
            currentProc.body.push(line);
          } else if (/^End\s+(Sub|Function)/i.test(trimmed) && currentProc) {
            // End of procedure
            if (currentProc.body.length === 0 || 
                currentProc.body.every(line => line.trim() === '' || line.trim().startsWith("'"))) {
              currentProc.isStub = true;
            }
            procedures.push(currentProc);
            currentProc = null;
          } else if (trimmed.startsWith("'") && !currentProc) {
            // Collect comments before procedures
            commentBuffer.push(trimmed.substring(1).trim());
          }
        }
        
        if (currentProc) {
          if (currentProc.body.length === 0 || 
              currentProc.body.every(line => line.trim() === '' || line.trim().startsWith("'"))) {
            currentProc.isStub = true;
          }
          procedures.push(currentProc);
        }
        
        return { procedures, moduleInfo };
      }

      // Parse procedure parameters
      function parseParameters(paramString) {
        if (!paramString || paramString === '()') return [];
        
        const params = paramString.slice(1, -1).split(',');
        return params.map(param => {
          const trimmed = param.trim();
          const match = trimmed.match(/^(Optional\s+)?(ByRef\s+|ByVal\s+)?(\w+)\s+(As\s+(\w+))?(\s*=\s*(.+))?/i);
          
          if (match) {
            return {
              name: match[3],
              isOptional: !!match[1],
              passingMethod: match[2] ? match[2].trim() : 'ByRef',
              dataType: match[5] || 'Variant',
              defaultValue: match[7] || null
            };
          }
          return { name: trimmed, dataType: 'Variant' };
        });
      }

      // Generate comprehensive Markdown documentation
      function generateEnhancedDocumentation(procedures, moduleInfo, filename) {
        const moduleName = filename.replace(/\.[^/.]+$/, "").replace(/.*[/\\]/, "");
        const timestamp = new Date().toISOString().split('T')[0];
        
        let doc = `# ${moduleName} Module\n\n`;
        doc += `**File Path:** \`${filename}\`\n`;
        doc += `**Generated:** ${timestamp}\n`;
        doc += `**Intent:** Development documentation and code analysis\n\n`;
        
        // Module analysis
        doc += `## Module Analysis\n`;
        doc += `- **Option Explicit**: ${moduleInfo.hasOptionExplicit ? '✅ Enabled' : '⚠️ Missing'}\n`;
        doc += `- **Public procedures**: ${procedures.filter(p => p.visibility === 'public').length}\n`;
        doc += `- **Private procedures**: ${procedures.filter(p => p.visibility === 'private').length}\n`;
        doc += `- **Constants**: ${moduleInfo.constants.length}\n`;
        doc += `- **Variables**: ${moduleInfo.declarations.length}\n\n`;
        
        if (!moduleInfo.hasOptionExplicit) {
          doc += `> ⚠️ **Warning**: Consider adding \`Option Explicit\` to enforce variable declarations.\n\n`;
        }
        
        // Constants section
        if (moduleInfo.constants.length > 0) {
          doc += `## Constants\n`;
          moduleInfo.constants.forEach(constant => {
            doc += `- **${constant.name}** (${constant.visibility}): \`${constant.line}\`\n`;
          });
          doc += '\n';
        }
        
        // Group procedures by visibility
        const publicProcs = procedures.filter(p => p.visibility === 'public');
        const privateProcs = procedures.filter(p => p.visibility === 'private');
        
        // Public procedures
        if (publicProcs.length > 0) {
          doc += `## Public Procedures\n\n`;
          publicProcs.forEach(proc => {
            doc += generateProcedureDoc(proc);
          });
        }
        
        // Private procedures
        if (privateProcs.length > 0) {
          doc += `## Private Procedures\n\n`;
          privateProcs.forEach(proc => {
            doc += generateProcedureDoc(proc);
          });
        }
        
        // Stub warnings
        const stubs = procedures.filter(p => p.isStub);
        if (stubs.length > 0) {
          doc += `## ⚠️ Incomplete Procedures\n\n`;
          doc += `The following procedures appear to be stubs or incomplete:\n\n`;
          stubs.forEach(stub => {
            doc += `- **${stub.procedureName}**: Consider implementing full logic\n`;
          });
          doc += '\n';
        }
        
        return doc;
      }

      // Generate documentation for individual procedures
      function generateProcedureDoc(proc) {
        let doc = `### \`${proc.procedureName}(`;
        
        // Add parameter signature
        if (proc.parameters.length > 0) {
          const paramSig = proc.parameters.map(p => {
            let sig = p.name;
            if (p.dataType !== 'Variant') sig += ` As ${p.dataType}`;
            if (p.isOptional) sig = `Optional ${sig}`;
            if (p.defaultValue) sig += ` = ${p.defaultValue}`;
            return sig;
          }).join(', ');
          doc += paramSig;
        }
        
        doc += ')';
        if (proc.returnType) {
          doc += ` As ${proc.returnType}`;
        }
        doc += '`\n\n';
        
        if (proc.isStub) {
          doc += `> ⚠️ **Note**: This procedure appears to be a stub. Consider implementing full logic.\n\n`;
        }
        
        // Parameters
        if (proc.parameters.length > 0) {
          doc += '**Parameters:**\n';
          proc.parameters.forEach(param => {
            doc += `- \`${param.name}\` (${param.dataType})`;
            if (param.isOptional) doc += ' - Optional';
            if (param.defaultValue) doc += ` - Default: ${param.defaultValue}`;
            doc += '\n';
          });
          doc += '\n';
        } else {
          doc += '**Parameters:** None\n\n';
        }
        
        // Return value
        if (proc.returnType) {
          doc += `**Returns:** ${proc.returnType}\n\n`;
        } else {
          doc += '**Returns:** None\n\n';
        }
        
        // Comments
        if (proc.comments.length > 0) {
          doc += '**Description:**\n';
          proc.comments.forEach(comment => {
            doc += `${comment}\n`;
          });
          doc += '\n';
        }
        
        return doc;
      }

      const { procedures, moduleInfo } = parseVBACode(contents, filename || 'Unknown');
      const documentation = generateEnhancedDocumentation(procedures, moduleInfo, filename || 'Unknown');
      
      return {
        content: [
          {
            type: "text",
            text: documentation
          }
        ],
      };
    } catch (error) {
      throw new Error(`Failed to parse VBA code: ${error.message}`);
    }
  }
);

// Start the server
await server.connect(new StdioServerTransport());
