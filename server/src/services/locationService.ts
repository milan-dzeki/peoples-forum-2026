import AppError from '@/utils/appError';
import { Country, State } from 'country-state-city';

class LocationService {
  getCountries (): { name: string; isoCode: string; flag: string }[] {
    const countries = Country.getAllCountries();
    return countries.map((country) => ({
      name: country.name,
      isoCode: country.isoCode,
      flag: country.flag
    }));
  }

  getStatesOfCountry (countryCode: unknown): { name: string; isoCode: string }[] {
    if (!countryCode || typeof countryCode !== 'string') {
      throw new AppError(400, 'Invalid country code provided.');
    }
    const states = State.getStatesOfCountry(countryCode);
    return states.map((state) => ({ name: state.name, isoCode: state.isoCode }));
  }
}

export default LocationService;