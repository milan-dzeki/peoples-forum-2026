export interface CloudinaryFile {
  secure_url: string;
  public_id: string;
}

export type FileWithPath = File & { path: string };

export type ApiFilesType = { [fileName: string]: FileWithPath } | undefined;

export type ValidateStringResult = {
  success: true;
  validatedField: string
}
| {
  success: false;
  error: string
}