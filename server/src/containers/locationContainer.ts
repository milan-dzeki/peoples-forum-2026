import LocationService from '@/services/locationService';
import LocationController from '@/controllers/locationController';
import LocationRouter from '@/routes/locationRouter';

const locationService = new LocationService();
const locationController = new LocationController(locationService);

const locationRouter = new LocationRouter(locationController);

export { locationRouter };