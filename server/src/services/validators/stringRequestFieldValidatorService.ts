import type { ValidateStringResult } from '@/types/common';
import { type StringRequestFieldValidatorServiceParams } from '@/types/services/validators/stringRequestFieldValidatorService';
import AppError from '@/utils/appError';

class StringRequestFieldValidatorService {
  private handleResult ({ field, errors, shouldThrowError }: {
    field?: string;
    errors: string[];
    shouldThrowError: boolean
  }): ValidateStringResult {
    if (shouldThrowError && errors.length > 0) {
      throw new AppError(400, errors[0] ?? 'Validation error');
    }

    const errorMsg = errors.join('. ');

    return errorMsg.trim().length > 0 || field === undefined
      ? { success: false, error: errorMsg }
      : { success: true, validatedField: field }
  }

  validate ({
    field,
    options = {},
    fieldName,
    requiredErrorMsg,
    shouldThrowError = false,
    canBeEmptyString = false
  }: StringRequestFieldValidatorServiceParams): ValidateStringResult {
    const errors: string[] = [];

    if (typeof field !== 'string') {
      errors.push(requiredErrorMsg ?? `Invalid ${fieldName ?? 'field'}: text is required.`);
      return this.handleResult({ errors, shouldThrowError });
    }

    if (field.trim().length === 0) {
      if (!canBeEmptyString) {
        errors.push(requiredErrorMsg ?? `Invalid ${fieldName ?? 'field'}: text is required.`);
        return this.handleResult({ errors, shouldThrowError });
      }

      return { success: true, validatedField: field };
    }

    const value = field.trim();

    if (options.minlength && value.length < options.minlength.value) {
      errors.push(options.minlength.errorMsg);
    }

    if (options.maxlength && value.length > options.maxlength.value) {
      errors.push(options.maxlength.errorMsg);
    }

    if (options.maxWordsAllowed) {
      const wordCount = value.split(/\s+/).length;
      if (wordCount > options.maxWordsAllowed.value) {
        errors.push(options.maxWordsAllowed.errorMsg);
      }
    }

    return this.handleResult({ field, errors, shouldThrowError });
  }

  extractStringResult(params: {
    result: ValidateStringResult;
    shouldTrim?: boolean;
    setToNullIfEmpty?: false;
  }): string;
  extractStringResult(params: {
    result: ValidateStringResult;
    shouldTrim?: boolean;
    setToNullIfEmpty: true;
  }): string | null;
  extractStringResult({
    result,
    shouldTrim = false,
    setToNullIfEmpty = false
  }: {
    result: ValidateStringResult;
    shouldTrim?: boolean;
    setToNullIfEmpty?: boolean;
  }): string | null {
    const reduced = result.success
      ? (shouldTrim ? result.validatedField.trim() : result.validatedField)
      : '';

    return setToNullIfEmpty && !reduced ? null : reduced;
  }
}

export default StringRequestFieldValidatorService;