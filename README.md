# VBA Model Context Protocol

A Model Context Protocol (MCP) server that provides automatic documentation generation for VBA (Visual Basic for Applications) modules.

## 🚀 Features

- **Automatic VBA Code Parsing**: Extracts procedures, parameters, return types, and visibility modifiers
- **Comprehensive Documentation**: Generates structured Markdown documentation with module analysis
- **Code Quality Insights**: Identifies missing `Option Explicit`, incomplete procedures, and best practices
- **Parameter Analysis**: Detailed parameter documentation with types, optional flags, and default values
- **Comment Extraction**: Preserves and formats code comments in documentation
- **MCP Integration**: Works as a Model Context Protocol server for AI-assisted development

## 📋 Requirements

- Node.js 18.0.0 or higher
- Model Context Protocol compatible client

## 🔧 Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

## 🎯 Usage

### As MCP Server

Start the server:
```bash
npm start
```

The server will run via stdio and accept JSON-RPC requests according to the Model Context Protocol specification.

### Available Tools

#### `document` Tool

Generates Markdown documentation from VBA code.

**Parameters:**
- `contents` (required): Raw VBA code as string
- `filename` (optional): Name of the .bas file

**Example Request:**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "document",
    "arguments": {
      "contents": "Option Explicit\n\nPublic Sub Hello()\n  Debug.Print \"Hello World\"\nEnd Sub",
      "filename": "Example.bas"
    }
  }
}
```

## 📝 Generated Documentation Features

The tool generates comprehensive documentation including:

- **Module Header**: File path, generation date, and purpose
- **Module Analysis**: Statistics on procedures, constants, variables, and code quality
- **Public Procedures**: Complete documentation of public subs and functions
- **Private Procedures**: Documentation of internal procedures
- **Parameter Details**: Type information, optional flags, default values
- **Return Types**: Function return type documentation
- **Code Quality Warnings**: Missing Option Explicit, incomplete procedures
- **Comment Extraction**: Preserves code comments in documentation

## 📊 Example Output

```markdown
# Example Module

**File Path:** `Example.bas`
**Generated:** 2025-08-22
**Intent:** Development documentation and code analysis

## Module Analysis
- **Option Explicit**: ✅ Enabled
- **Public procedures**: 1
- **Private procedures**: 0
- **Constants**: 0
- **Variables**: 0

## Public Procedures

### `Hello()`

**Parameters:** None

**Returns:** None

**Description:**
Displays a hello world message
```

## 🏗️ Project Structure

```
├── mcp-server.js              # Main MCP server implementation
├── package.json               # Node.js package configuration
├── README.md                  # This file
└── Tests/                     # Test files and examples
    ├── AccessControl.bas      # Example VBA module
    └── AccessControl_Documentation.md  # Example documentation
```

## 🧪 Testing

The project includes example VBA files in the `Tests/` directory for testing the documentation generation functionality.

## 🔍 Supported VBA Constructs

Currently supports:
- **Procedures**: Public/Private Subs and Functions
- **Parameters**: All parameter types with modifiers (ByRef/ByVal, Optional)
- **Return Types**: Function return type detection
- **Comments**: Single-line comments (')
- **Module Options**: Option Explicit detection
- **Variables**: Public, Private, and Dim declarations
- **Constants**: Public and Private constants

## ⚠️ Known Limitations

- MCP SDK v1.17.3 has compatibility issues with JSON-RPC parsing
- Variable detection may include procedure declarations in count
- Limited support for VBA Classes and advanced constructs
- Comments are associated with procedures but not always perfectly aligned

## 🔄 Alternative Usage

If MCP integration issues persist, the core parsing logic can be extracted and used independently for VBA documentation generation.

## 📄 License

MIT

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues and enhancement requests.

---

**Note**: This project demonstrates VBA code analysis and documentation automation capabilities through the Model Context Protocol framework.
