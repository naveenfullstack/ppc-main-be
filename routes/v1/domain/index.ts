import { Router } from 'express';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';
import { addDomains } from './addDomains';
import { getDomains, getDomainById } from './getDomains';
import { updateDomains } from './updateDomains';
import { removeDomains } from './removeDomains';
import { domainStatus } from './domainStatus';
import dnsRoutes from './dns/index';

const router = Router();

// Domain routes - all require JWT authentication
router.post('/', jwtMiddleware, addDomains);
router.post('/status', jwtMiddleware, getDomains);
router.get('/status/:domainId', jwtMiddleware, domainStatus);
router.get('/:domainId', jwtMiddleware, getDomainById);
router.put('/:domainId', jwtMiddleware, updateDomains);
router.delete('/remove/:workspaceId/:zoneId', jwtMiddleware, removeDomains);

// Mount DNS routes
router.use('/dns', dnsRoutes);

export default router;
