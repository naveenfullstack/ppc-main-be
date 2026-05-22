import { Router } from 'express';
import { createRecord } from './createRecord';
import { getRecords } from './getRecords';
import { updateRecord } from './updateRecord';
import { deleteRecord } from './deleteRecord';

const router = Router({ mergeParams: true });

router.post('/record/:collectionId', createRecord);
router.get('/records/:collectionId', getRecords);
router.put('/record/:collectionId/:recordId', updateRecord);
router.delete('/record/:collectionId/:recordId', deleteRecord);

export default router;
