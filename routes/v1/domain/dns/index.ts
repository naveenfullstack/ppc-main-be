import { Router } from 'express';
import { jwtMiddleware } from '../../../../shared/middleware/jwtMiddleware';
import { addDnsRecord } from './addDns';
import { getDnsRecords } from './getDns';
import { removeDnsRecord } from './removeDns';

const router = Router({ mergeParams: true });

// DNS record routes - all require JWT authentication
router.post('/:workspaceId/:zoneId', jwtMiddleware, addDnsRecord);
router.get('/:workspaceId/:zoneId', jwtMiddleware, getDnsRecords);
router.delete('/:workspaceId/:zoneId/:dnsRecordId', jwtMiddleware, removeDnsRecord);

export default router;
