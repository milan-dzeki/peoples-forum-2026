import type { ValidatableFile } from '@/types/services/validators/fileValidatorService';

class FileValidatorService {
  private handleResult (errors: string[]): string {
    return errors.join('. ');
  }

  private isValidatableFile (file: unknown): file is ValidatableFile {
    if (typeof file !== 'object' || file === null) {
      return false;
    }

    const candidate = file as Record<string, unknown>;

    return (
      typeof candidate.size === 'number' &&
      typeof candidate.path === 'string' &&
      typeof candidate.type === 'string'
    );
  }

  validate ({
    file,
    maxAllowedSize,
    allowedTypes,
    entityName
  }: {
    file: unknown;
    maxAllowedSize: {
      value: number;
      text: string;
    };
    allowedTypes: string[];
    entityName?: string;
  }): string {
    if (!this.isValidatableFile(file)) {
      return 'Invalid file format provided';
    }

    const errors: string[] = [];

    if (file.size > maxAllowedSize.value) {
      errors.push(`${entityName ?? 'File'} must be under ${maxAllowedSize.text}`)
    }

    if (!allowedTypes.includes(file.type)) {
      errors.push(`${entityName ?? 'File'} type is not allowed. It can only be one of these: ${allowedTypes.join(', ')}`);
    }

    return this.handleResult(errors);
  }
}

export default FileValidatorService;