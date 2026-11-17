import type { Request, Response } from 'express';
import catchAsync from '@/utils/catchAsync';
import LocationService from '@/services/locationService';

class LocationController {
  constructor (private readonly locationService: LocationService) {}

  getCountries = catchAsync (async (
    _: Request,
    response: Response
  ) => {
    const countries = this.locationService.getCountries();
    return response.status(200).json({
      status: 'success',
      data: { countries }
    });
  });

  getStatesOfCountry = catchAsync (async (
    request: Request,
    response: Response
  ) => {
    const countryCode = request.params?.countryCode;
    const states = this.locationService.getStatesOfCountry(countryCode);
    return response.status(200).json({
      status: 'success',
      data: { states }
    });
  });

  getCitiesOfState = catchAsync (async (
    request: Request,
    response: Response
  ) => {
    const countryCode = request.params?.countryCode;
    const stateCode = request.params?.stateCode;

    const cities = this.locationService.getCitiesOfState(countryCode, stateCode);
    return response.status(200).json({
      status: 'success',
      data: { cities }
    });
  });

  getCitiesOfCountry = catchAsync (async (
    request: Request,
    response: Response
  ) => {
    const countryCode = request.params?.countryCode;

    const cities = this.locationService.getCitiesOfCountry(countryCode);
    return response.status(200).json({
      status: 'success',
      data: { cities }
    });
  });
}

export default LocationController;