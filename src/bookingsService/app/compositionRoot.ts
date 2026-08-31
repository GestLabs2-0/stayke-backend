import type { ForBookingsRepo } from '../ports/drivens/ForBookingsRepo.js';
import { BookingsCore } from './bookingsCore.js';

export function compose(repo: ForBookingsRepo): BookingsCore {
	return new BookingsCore(repo);
}
