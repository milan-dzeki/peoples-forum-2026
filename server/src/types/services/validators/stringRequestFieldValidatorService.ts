interface StringValidateOptions {
  minlength?: {
    value: number;
    errorMsg: string;
  };
  maxlength?: {
    value: number;
    errorMsg: string;
  };
  maxWordsAllowed?: {
    value: number;
    errorMsg: string;
  };
}

export interface StringRequestFieldValidatorServiceParams {
  field: unknown;
  options?: StringValidateOptions;
  requiredErrorMsg?: string;
  fieldName?: string;
  shouldThrowError?: boolean;
  canBeEmptyString?: boolean;
}