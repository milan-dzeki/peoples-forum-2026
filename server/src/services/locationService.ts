import { Country, State, City } from 'country-state-city';
import type { CountryMinimal } from '@/types/location';
import AppError from '@/utils/appError';

class LocationService {
  getCountries (): CountryMinimal[] {
    const countries = Country.getAllCountries();
    return countries.map((country) => ({
      name: country.name,
      isoCode: country.isoCode,
      flag: country.flag
    }));
  }

  getStatesOfCountry (countryCode: unknown): { name: string; countryCode: string; isoCode: string }[] {
    if (!countryCode || typeof countryCode !== 'string') {
      throw new AppError(400, 'Invalid country code provided.');
    }
    const states = State.getStatesOfCountry(countryCode);
    return states.map((state) => ({ name: state.name, countryCode: state.countryCode, isoCode: state.isoCode }));
  }

  getCitiesOfState (countryCode: unknown, stateCode: unknown): {
    name: string;
    countryCode: string;
    stateCode: string;
  }[] {
    if (!countryCode || typeof countryCode !== 'string') {
      throw new AppError(400, 'Invalid country code provided.');
    }

    if (!stateCode || typeof stateCode !== 'string') {
      throw new AppError(400, 'Invalid state code provided.');
    }

    const cities = City.getCitiesOfState(countryCode, stateCode);
    return cities.map((city) => ({
      name: city.name,
      countryCode: city.countryCode,
      stateCode: city.stateCode
    }));
  }

  getCitiesOfCountry (countryCode: unknown): {
    name: string;
    countryCode: string;
    stateCode: string;
  }[] {
    if (!countryCode || typeof countryCode !== 'string') {
      throw new AppError(400, 'Invalid country code provided.');
    }
    const cities = City.getCitiesOfCountry(countryCode);

    if (!cities) {
      return [];
    }
    
    return cities.map((city) => ({
      name: city.name,
      countryCode: city.countryCode,
      stateCode: city.stateCode
    }));
  }
}

export default LocationService;