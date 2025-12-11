import * as XLSX from 'xlsx';
import type { Workspace, Project, Version, Component } from '@/types/inventory';

interface ParsedRow {
  location: string;
  description: string;
  designator: string;
  manufacturer: string;
  mfgPn: string;
  supplier: string;
  supplierPn: string;
  labStock: number;
  projectVersion: string;
  rowIndex: number;
}

function generateId(): string {
  return crypto.randomUUID();
}

function parseVersionFromString(str: string): { project: string; version: string } {
  // Pattern: "Project / Version" from column K
  const slashMatch = str.match(/^(.+?)\s*\/\s*(.+)$/);
  if (slashMatch) {
    return {
      project: slashMatch[1].trim(),
      version: slashMatch[2].trim()
    };
  }
  
  // Fallback: try to detect version patterns like V1R1, _1.1
  const versionPatterns = [
    /^(.+?)_(V\d+R\d+)$/i,
    /^(.+?)_(\d+\.\d+)$/,
    /^(.+?)\s+(V\d+R\d+)$/i,
  ];
  
  for (const pattern of versionPatterns) {
    const match = str.match(pattern);
    if (match) {
      return {
        project: match[1].trim(),
        version: match[2].trim()
      };
    }
  }
  
  return { project: str, version: 'Default' };
}

function parseSheet(sheet: XLSX.WorkSheet, sheetName: string): Workspace {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
  const rows: ParsedRow[] = [];
  
  // Start from row 2 (index 1) to skip header
  for (let r = 1; r <= range.e.r; r++) {
    const getCell = (col: number): string => {
      const addr = XLSX.utils.encode_cell({ r, c: col });
      const cell = sheet[addr];
      return cell ? String(cell.v || '').trim() : '';
    };
    
    const getCellNum = (col: number): number => {
      const addr = XLSX.utils.encode_cell({ r, c: col });
      const cell = sheet[addr];
      return cell && typeof cell.v === 'number' ? cell.v : parseInt(String(cell?.v || '0')) || 0;
    };
    
    // Column K (index 10) contains Project / Version
    const projectVersion = getCell(10);
    const description = getCell(1);  // Column B
    const designator = getCell(2);   // Column C
    
    // Skip empty rows or header-like rows
    if (!projectVersion && !description && !designator) continue;
    if (!projectVersion) continue;
    
    rows.push({
      location: getCell(0),       // Column A
      description,
      designator,
      manufacturer: getCell(3),   // Column D
      mfgPn: getCell(4),          // Column E
      supplier: getCell(5),       // Column F
      supplierPn: getCell(6),     // Column G
      labStock: getCellNum(7),    // Column H
      projectVersion,
      rowIndex: r + 1             // 1-based for Google Sheets API
    });
  }
  
  // Group by project and version
  const projectMap = new Map<string, Map<string, Component[]>>();
  
  for (const row of rows) {
    const { project, version } = parseVersionFromString(row.projectVersion);
    
    if (!projectMap.has(project)) {
      projectMap.set(project, new Map());
    }
    
    const versionMap = projectMap.get(project)!;
    if (!versionMap.has(version)) {
      versionMap.set(version, []);
    }
    
    versionMap.get(version)!.push({
      id: generateId(),
      description: row.description,
      designator: row.designator,
      mfgPn: row.mfgPn,
      labStock: row.labStock,
      manufacturer: row.manufacturer,
      supplier: row.supplier,
      supplierPn: row.supplierPn,
      rowIndex: row.rowIndex
    });
  }
  
  // Convert to workspace structure
  const projects: Project[] = [];
  
  projectMap.forEach((versionMap, projectName) => {
    const versions: Version[] = [];
    
    versionMap.forEach((components, versionName) => {
      versions.push({
        id: generateId(),
        name: versionName,
        components,
        createdAt: new Date()
      });
    });
    
    projects.push({
      id: generateId(),
      name: projectName,
      versions,
      createdAt: new Date()
    });
  });
  
  return {
    id: generateId(),
    name: sheetName,
    projects,
    createdAt: new Date()
  };
}

export function parseExcelFile(buffer: ArrayBuffer): Workspace[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const workspaces: Workspace[] = [];
  
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const workspace = parseSheet(sheet, sheetName);
    
    // Only add workspaces that have projects
    if (workspace.projects.length > 0) {
      workspaces.push(workspace);
    }
  }
  
  return workspaces;
}

export function exportToExcel(workspaces: Workspace[]): Blob {
  const workbook = XLSX.utils.book_new();
  
  for (const workspace of workspaces) {
    const rows: unknown[][] = [
      ['Location:', 'Description', 'Designator', 'MFG', 'MFG PN', 'Supplier', 'Supplier PN', 'Lab stock', '', '', '']
    ];
    
    for (const project of workspace.projects) {
      for (const version of project.versions) {
        // Add project header row
        rows.push([project.name, '', '', '', '', '', '', '', '', '', `${project.name} / ${version.name}`]);
        
        for (const comp of version.components) {
          rows.push([
            '',
            comp.description,
            comp.designator,
            comp.manufacturer || '',
            comp.mfgPn,
            comp.supplier || '',
            comp.supplierPn || '',
            comp.labStock,
            '',
            '',
            `${project.name} / ${version.name}`
          ]);
        }
      }
    }
    
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, workspace.name);
  }
  
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
