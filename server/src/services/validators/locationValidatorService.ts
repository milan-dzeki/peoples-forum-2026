import type { LocationValidationResult } from '@/types/services/validators/locationValidatorService';
import type { CityMinimal, CountryMinimal, StateMinimal } from '@/types/location';
import LocationService from '@/services/locationService';

class LocationValidatorService {
  constructor (private readonly locationService: LocationService) {}

  private validateCountry ({
    field,
    isRequired = false
  }: {
    field: unknown;
    isRequired?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedCountry: CountryMinimal | null;
  } {
    if (!field && !isRequired) {
      return { success: true, validatedCountry: null };
    }

    const errorMsg = 'Invalid country provided.';

    if (!field || typeof field !== 'string') {
      return { success: false, error: errorMsg };
    }

    const targetCountry = this.locationService
      .getCountries()
      .find((item) => item.name.toLowerCase() === field.toLowerCase());

    if (!targetCountry) {
      return { success: false, error: errorMsg };
    }

    return { success: true, validatedCountry: targetCountry };
  }

  private validateState ({
    field,
    countryCode,
    isRequired = false
  }: {
    field: unknown;
    countryCode: string;
    isRequired?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedState: StateMinimal | null
  } {
    if (!field && !isRequired) {
      return { success: true, validatedState: null };
    }

    if (countryCode !== 'US') {
      return { success: false, error: 'States are only supported for US.' };
    }

    if (!field || typeof field !== 'string') {
      return { success: false, error: 'Invalid state provided.' };
    }

    const targetState = this.locationService
      .getStatesOfCountry(countryCode)
      .find((state) => state.name.toLowerCase() === field.toLowerCase());

    if (!targetState) {
      return { success: false, error: 'State not found in list.' };
    }

    return { success: true, validatedState: targetState };
  }

  private validateCity ({
    field,
    countryCode,
    stateCode,
    isRequired = false
  }: {
    field: unknown;
    countryCode: string;
    stateCode?: string;
    isRequired?: boolean;
  }): {
    success: false;
    error: string;
  } | {
    success: true;
    validatedCity: CityMinimal | null
  } {
    if (!field && !isRequired) {
      return { success: true, validatedCity: null };
    }

    if (!field || typeof field !== 'string') {
      return { success: false, error: 'Invalid city provided.' };
    }

    const providedCity = field.trim().toLowerCase();

    const targetCity = stateCode
      ? this.locationService
        .getCitiesOfState(countryCode, stateCode)
        .find((city) => city.name.toLowerCase() === providedCity)
      : this.locationService
        .getCitiesOfCountry(countryCode)
        .find((city) => city.name.toLowerCase() === providedCity);

    if (!targetCity) {
      return { success: false, error: 'City not found in list.' };
    }

    return { success: true, validatedCity: targetCity };
  }

  validate ({
    fields,
    isCountryRequired = false,
    isStateRequired = false,
    isCityRequired = false
  }: {
    fields: {
      country: unknown;
      state?: unknown;
      city?: unknown;
    };
    isCountryRequired?: boolean;
    isStateRequired?: boolean;
    isCityRequired?: boolean;
  }): LocationValidationResult {
    if (fields.country === undefined || fields.state === undefined || fields.city === undefined) {
      return { success: false, error: 'All values must be provided.' };
    }

    const countryResult = this.validateCountry({
      field: fields.country,
      isRequired: isCountryRequired
    });

    if (!countryResult.success) {
      return countryResult;
    }

    if (!countryResult.validatedCountry) {
      return {
        success: true,
        validatedFields: {
          country: null,
          state: null,
          city: null
        }
      };
    }

    const country = countryResult.validatedCountry;
    const countryCode = country.isoCode;

    const stateResult = this.validateState({
      field: fields.state,
      countryCode,
      isRequired: isStateRequired
    });

    if (!stateResult.success) {
      return stateResult;
    }

    const cityResult = this.validateCity({
      field: fields.city,
      countryCode,
      isRequired: isCityRequired,
      ...(stateResult.validatedState ? {
        stateCode: stateResult.validatedState.isoCode
      } : {})
    });

    if (!cityResult.success) {
      return cityResult;
    }

    return {
      success: true,
      validatedFields: {
        country: country.name,
        state: stateResult.validatedState?.name ?? null,
        city: cityResult.validatedCity?.name ?? null
      }
    };
  }
}

export default LocationValidatorService;