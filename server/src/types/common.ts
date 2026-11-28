export interface CloudinaryFile {
  secure_url: string;
  public_id: string;
}

export type ApiFilesType = { [fileName: string]: File & { path: string } } | undefined;

export type ValidateStringResult = {
  success: true;
  validatedField: string
}
| {
  success: false;
  error: string
};

export type FileWithPath = File & { path: string };