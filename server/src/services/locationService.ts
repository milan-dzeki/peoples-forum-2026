import { Country } from 'country-state-city';

class LocationService {
  getCountries (): { name: string; isoCode: string; flag: string }[] {
    const countries = Country.getAllCountries();
    return countries.map((country) => ({
      name: country.name,
      isoCode: country.isoCode,
      flag: country.flag
    }));
  }
}

export default LocationService;