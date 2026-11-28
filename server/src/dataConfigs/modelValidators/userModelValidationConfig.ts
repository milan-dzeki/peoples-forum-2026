const FIELDS_ALLOWED_LENGTHS = {
  firstName: {
    minlength: 2,
    maxlength: 20,
    maxWords: 2
  },
  lastName: {
    minlength: 2,
    maxlength: 20,
    maxWords: 2
  },
  password: {
    minlength: 6,
    maxlength: 20
  }
} as const;

const userModelValidationConfig = {
  firstName: {
    requiredErrorMsg: 'First Name is required.',
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS.firstName.minlength,
      errorMsg: `First Name must have at least ${FIELDS_ALLOWED_LENGTHS.firstName.minlength} characters.`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS.firstName.maxlength,
      errorMsg: `First Name must have no more than ${FIELDS_ALLOWED_LENGTHS.firstName.maxlength} characters.`
    },
    maxWordsAllowed: {
      value: FIELDS_ALLOWED_LENGTHS.firstName.maxWords,
      errorMsg: `No more that ${FIELDS_ALLOWED_LENGTHS.firstName.maxWords} are allowed.`
    }
  },
  lastName: {
    requiredErrorMsg: 'Last Name is required.',
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS.lastName.minlength,
      errorMsg: `Last Name must have at least ${FIELDS_ALLOWED_LENGTHS.lastName.minlength} characters.`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS.lastName.maxlength,
      errorMsg: `Last Name must have no more than ${FIELDS_ALLOWED_LENGTHS.lastName.maxlength} characters.`
    },
    maxWordsAllowed: {
      value: FIELDS_ALLOWED_LENGTHS.lastName.maxWords,
      errorMsg: `No more that ${FIELDS_ALLOWED_LENGTHS.lastName.maxWords} words are allowed.`
    }
  },
  email: {
    requiredErrorMsg: 'Email is required.',
    invalidEmailErrorMsg: 'Email with valid format is required.',
    emailExistsInDatabaseErrorMsg: 'Email is already taken.'
  },
  password: {
    requiredErrorMsg: 'Password is required.',
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS.password.minlength,
      errorMsg: `Password must contain at least ${FIELDS_ALLOWED_LENGTHS.password.minlength} characters`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS.password.maxlength,
      errorMsg: `Password must not exceed ${FIELDS_ALLOWED_LENGTHS.password.maxlength} characters.`
    }
  },
  passwordConfirm: {
    requiredErrorMsg: 'Password confirmation is required.',
    passwordsNotSameErrorMgs: 'Passwords must be the same.'
  }
};

export default userModelValidationConfig;