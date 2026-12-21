import { Router } from 'express';
import { getRegions } from '../helpers/utils/globalutils.js';
const router = Router({ mergeParams: true });
import { cacheFor } from '../helpers/quickcache.js';
router.get('/regions', cacheFor(60 * 60 * 5, true), (_req, res) => {
    return res.status(200).json(getRegions());
});
export default router;
//# sourceMappingURL=voice.js.map