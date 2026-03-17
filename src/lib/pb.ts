import PocketBase from "pocketbase";

const pb = new PocketBase("https://db.mkg.vn");

// ─── Types ───
export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string;
  created: string;
  updated: string;
}

export interface MdFile {
  id: string;
  project: string;
  name: string;
  content: string;
  order: number;
  created: string;
}

export interface Highlight {
  id: string;
  file: string;
  text: string;
  note: string;
  color: string;
  startOffset: number;
  endOffset: number;
  created: string;
}

// ─── Projects ───
export async function getProjects(): Promise<Project[]> {
  const records = await pb.collection("mdv_projects").getFullList<Project>({
    sort: "-created",
  });
  return records;
}

export async function createProject(
  name: string,
  description = ""
): Promise<Project> {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return pb.collection("mdv_projects").create<Project>({
    name,
    slug: `${slug}-${Date.now().toString(36)}`,
    description,
  });
}

export async function getProjectBySlug(slug: string): Promise<Project> {
  return pb
    .collection("mdv_projects")
    .getFirstListItem<Project>(`slug="${slug}"`);
}

export async function deleteProject(id: string): Promise<void> {
  await pb.collection("mdv_projects").delete(id);
}

// ─── Files ───
export async function getFiles(projectId: string): Promise<MdFile[]> {
  return pb.collection("mdv_files").getFullList<MdFile>({
    filter: `project="${projectId}"`,
    sort: "order,name",
  });
}

export async function uploadFile(
  projectId: string,
  name: string,
  content: string,
  order = 0
): Promise<MdFile> {
  return pb.collection("mdv_files").create<MdFile>({
    project: projectId,
    name,
    content,
    order,
  });
}

export async function updateFileContent(
  fileId: string,
  content: string
): Promise<MdFile> {
  return pb.collection("mdv_files").update<MdFile>(fileId, { content });
}

export async function deleteFile(id: string): Promise<void> {
  await pb.collection("mdv_files").delete(id);
}

// ─── Highlights ───
export async function getHighlights(fileId: string): Promise<Highlight[]> {
  return pb.collection("mdv_highlights").getFullList<Highlight>({
    filter: `file="${fileId}"`,
    sort: "startOffset",
  });
}

export async function saveHighlight(data: {
  file: string;
  text: string;
  note: string;
  color: string;
  startOffset: number;
  endOffset: number;
}): Promise<Highlight> {
  return pb.collection("mdv_highlights").create<Highlight>(data);
}

export async function updateHighlight(
  id: string,
  data: Partial<{ note: string; color: string }>
): Promise<Highlight> {
  return pb.collection("mdv_highlights").update<Highlight>(id, data);
}

export async function deleteHighlight(id: string): Promise<void> {
  await pb.collection("mdv_highlights").delete(id);
}

export default pb;
