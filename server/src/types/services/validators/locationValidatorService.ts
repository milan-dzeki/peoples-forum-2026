export type LocationValidationResult = { success: false; error: string }
  | {
    success: true,
    validatedFields: {
      country: string | null;
      state: string | null;
      city: string | null;
    }
  };