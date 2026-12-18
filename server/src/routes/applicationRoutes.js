const router = require('express').Router();
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');
const ctrl = require('../controllers/applicationController');
const { STATUSES } = require('../models/Application');

const idRule = param('id').isMongoId().withMessage('Invalid application id');

// `optional` is false for create (required fields) and true for update (partial)
const bodyRules = (optional) => {
  const req = (chain) => (optional ? chain.optional() : chain);
  return [
    req(body('company').trim().notEmpty().withMessage('Company is required').isLength({ max: 100 })),
    req(body('role').trim().notEmpty().withMessage('Role is required').isLength({ max: 100 })),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('location').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
    body('jobUrl').optional({ values: 'falsy' }).trim().isURL({ require_protocol: true }).withMessage('Job URL must be a valid URL including http(s)://'),
    body('appliedDate').optional({ values: 'falsy' }).isISO8601().withMessage('Applied date must be a valid date'),
    body('followUpDate').optional({ values: 'falsy' }).isISO8601().withMessage('Follow-up date must be a valid date'),
    body('notes').optional().trim().isLength({ max: 2000 }).withMessage('Notes must be 2000 characters or fewer'),
  ];
};

router.use(protect); // every route below needs a logged-in user

router.get(
  '/',
  [query('status').optional().isIn(STATUSES).withMessage('Invalid status filter')],
  validate,
  ctrl.list
);
router.get('/stats', ctrl.stats); // must be before '/:id'
router.post('/', bodyRules(false), validate, ctrl.create);
router.get('/:id', idRule, validate, ctrl.getOne);
router.put('/:id', idRule, bodyRules(true), validate, ctrl.update);
router.delete('/:id', idRule, validate, ctrl.remove);

module.exports = router;
