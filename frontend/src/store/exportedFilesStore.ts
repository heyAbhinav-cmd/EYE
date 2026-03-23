interface ExportedFile {
  id: string;
  name: string;
  category: 'malware' | 'forensics';
  source: string;
  uploadedBy: string;
  date: string;
  size: string;
  clearance: string;
}

const listeners: Array<(files: ExportedFile[]) => void> = [];
let exportedFiles: ExportedFile[] = [];

export function addExport(file: Omit<ExportedFile, 'id'>): void {
  const entry: ExportedFile = { ...file, id: `EXP-${Date.now()}` };
  exportedFiles = [entry, ...exportedFiles];
  listeners.forEach(l => l([...exportedFiles]));
}

export function getExports(): ExportedFile[] { return [...exportedFiles]; }

export function subscribeExports(listener: (files: ExportedFile[]) => void): () => void {
  listeners.push(listener);
  return () => {
    const i = listeners.indexOf(listener);
    if (i > -1) listeners.splice(i, 1);
  };
}

export function addMalwareLabExport(filename: string, analyst = 'Current Analyst'): void {
  addExport({
    name: filename,
    category: 'malware',
    source: 'MalwareLab',
    uploadedBy: analyst,
    date: new Date().toISOString().slice(0, 10),
    size: '1.2 MB',
    clearance: 'C',
  });
}

export function addForensicsExport(filename: string, analyst = 'Current Analyst'): void {
  addExport({
    name: filename,
    category: 'forensics',
    source: 'Forensics Lab',
    uploadedBy: analyst,
    date: new Date().toISOString().slice(0, 10),
    size: '4.7 MB',
    clearance: 'B',
  });
}
