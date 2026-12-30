// Which parts of `lists.privacy` are true for this build, in reading order.
export const sections = ({ social = false, ads = false } = {}) => ['device', 'unsaved', ...(social ? ['friends'] : []), 'server', ads ? 'adsOn' : 'ads', 'alerts', 'sharing', 'erase', 'age', 'changes'];
