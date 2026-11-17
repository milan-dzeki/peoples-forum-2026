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
}

export default LocationController;