import { Router } from 'express';
import LocationController from '@/controllers/locationController';

class LocationRouter {
  public readonly router = Router();

  constructor(private readonly locationController: LocationController) {
    this.initRoutes();
  }

  private initRoutes(): void {
    this.router.get('/countries', this.locationController.getCountries);
    this.router.get('/:countryCode/states', this.locationController.getStatesOfCountry);
  }
}

export default LocationRouter;