export interface CountryMinimal {
  name: string;
  isoCode: string;
  flag: string;
}

export interface StateMinimal {
  name: string;
  countryCode: string;
  isoCode: string;
}

export interface CityMinimal {
  name: string;
  countryCode: string;
  stateCode: string;
}