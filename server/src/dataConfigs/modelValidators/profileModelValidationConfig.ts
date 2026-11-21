import { PROFILE_FIELD_NAMES } from '@/constants/profile';

const {
  DESCRIPTION,
  OCCUPATION,
  HOBBIES
} = PROFILE_FIELD_NAMES;

const FIELDS_ALLOWED_LENGTHS = {
  [DESCRIPTION]: {
    minlength: 2,
    maxlength: 500
  },
  [OCCUPATION]: {
    minlength: 2,
    maxlength: 30
  },
  [HOBBIES]: {
    minlength: 2,
    maxlength: 20,
    maxitems: 20,
  }
} as const;

const profileModelValidationConfig = {
  [DESCRIPTION]: {
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS[DESCRIPTION].minlength,
      errorMsg: `Description must have at least ${FIELDS_ALLOWED_LENGTHS[DESCRIPTION].minlength} characters.`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS[DESCRIPTION].maxlength,
      errorMsg: `Description must have at least ${FIELDS_ALLOWED_LENGTHS[DESCRIPTION].maxlength} characters.`
    }
  },
  [OCCUPATION]: {
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS[OCCUPATION].minlength,
      errorMsg: `Occupation must have at least ${FIELDS_ALLOWED_LENGTHS[OCCUPATION].minlength} characters.`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS[OCCUPATION].maxlength,
      errorMsg: `Occupation must have at least ${FIELDS_ALLOWED_LENGTHS[OCCUPATION].maxlength} characters.`
    }
  },
  [HOBBIES]: {
    minlength: {
      value: FIELDS_ALLOWED_LENGTHS[HOBBIES].minlength,
      errorMsg: `Hobbie must have at least ${FIELDS_ALLOWED_LENGTHS[HOBBIES].minlength} characters.`
    },
    maxlength: {
      value: FIELDS_ALLOWED_LENGTHS[HOBBIES].maxlength,
      errorMsg: `Hobbie must have at least ${FIELDS_ALLOWED_LENGTHS[HOBBIES].maxlength} characters.`
    },
    maxitems: {
      value: FIELDS_ALLOWED_LENGTHS[HOBBIES].maxitems,
      errorMsg: `Can not add more than ${FIELDS_ALLOWED_LENGTHS[HOBBIES].maxitems} hobbies`
    },
    invalidListErrorMsg: 'Invalid hobbie list provided'
  }
} as const;

export default profileModelValidationConfig;