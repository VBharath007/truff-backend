import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseProvider } from '../../database/firebase.module';

export interface PricingRule {
  id: string;
  durationHours: number;
  membersCount: number;
  priceRupees: number;
}

export interface SyncTurf {
  id: string;
  slug: string;
  name: string;
  sport: string;
  ownerId?: string;
  ownerEmail?: string;
  subtitle?: string;
  badge?: string;
  surfaceTag?: string;
  discountOffer?: string;
  location: {
    address: string;
    area: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
    googleMapsUrl: string;
    distanceKm?: number;
    driveMins?: number;
    parkingNote?: string;
  };
  description: string;
  images: string[];
  gallery?: Array<{ src: string; alt: string; thumbLabel: string }>;
  operatingHours: { openHour: number; closeHour: number };
  defaultHourlyRate: number;
  peakPricePerHour?: number;
  facilities: string[];
  tags?: string[];
  specs?: Record<string, string>;
  manager?: Record<string, string>;
  pricingRules: PricingRule[];
}

export interface LeaveRecord {
  turfId: string;
  dateStr: string;
  reason?: string;
}

export interface BlockedSlotRecord {
  turfId: string;
  dateStr: string;
  hour: number;
  reason?: string;
}

export interface TurfBooking {
  id: string;
  turfId: string;
  turfName: string;
  turfLocation: string;
  dateStr: string;
  startTime: string;
  endTime: string;
  startHour: number;
  endHour: number;
  durationHours: number;
  membersCount: number;
  totalPriceRupees: number;
  status: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled';
  customerName: string;
  customerPhone: string;
  customerTeam?: string;
  notes?: string;
  createdAt: string;
}

export interface RegisteredTeam {
  id: string;
  name: string;
  captain: string;
  phone: string;
  sport: string;
  preferredTurfId?: string;
  tier?: string;
  avatarBg?: string;
  notes?: string;
  createdAt: string;
}

export interface TurfDatabaseState {
  turfs: SyncTurf[];
  leaves: LeaveRecord[];
  blockedSlots: BlockedSlotRecord[];
  bookings: TurfBooking[];
  teams: RegisteredTeam[];
}

function formatHour(hour: number): string {
  if (hour === 24 || hour === 0) return '12:00 AM';
  const period = hour >= 12 && hour < 24 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour < 10 ? `0${displayHour}` : displayHour}:00 ${period}`;
}

function isShuttleCourt(turf: Pick<SyncTurf, 'sport' | 'name'>): boolean {
  const s = `${turf.sport || ''} ${turf.name || ''}`.toLowerCase();
  return (
    s.includes('badminton') ||
    s.includes('shuttle') ||
    s.includes('settel')
  );
}

function resolveShuttlePrice(
  rules: PricingRule[],
  membersCount: number,
  multiplier: number,
): number | null {
  if (rules.length === 0) return null;
  const sorted = [...rules].sort((a, b) => a.membersCount - b.membersCount);
  const exact = sorted.find((r) => r.membersCount === membersCount);
  if (exact) return Math.round(exact.priceRupees * multiplier);
  const firstRule = sorted[0]!;
  if (membersCount < firstRule.membersCount) {
    const perPlayer =
      firstRule.priceRupees / Math.max(1, firstRule.membersCount);
    return Math.max(1, Math.round(perPlayer * membersCount * multiplier));
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const low = sorted[i]!;
    const high = sorted[i + 1]!;
    if (membersCount > low.membersCount && membersCount < high.membersCount) {
      const t =
        (membersCount - low.membersCount) /
        Math.max(1, high.membersCount - low.membersCount);
      const basePrice =
        low.priceRupees + t * (high.priceRupees - low.priceRupees);
      return Math.round(basePrice * multiplier);
    }
  }
  const maxRule = sorted[sorted.length - 1]!;
  const extra = Math.max(0, membersCount - maxRule.membersCount);
  const perHr =
    maxRule.priceRupees +
    extra * (maxRule.priceRupees / Math.max(1, maxRule.membersCount)) * 0.5;
  return Math.round(perHr * multiplier);
}

function calculateDynamicPrice(
  turf: SyncTurf,
  durationHours: number,
  membersCount: number,
): number {
  if (!isShuttleCourt(turf)) {
    return Math.round(turf.defaultHourlyRate * durationHours);
  }
  const rules = turf.pricingRules || [];
  const exact = rules.find(
    (r) => r.durationHours === durationHours && r.membersCount === membersCount,
  );
  if (exact) return exact.priceRupees;

  const durPrice = resolveShuttlePrice(
    rules.filter((r) => r.durationHours === durationHours),
    membersCount,
    1,
  );
  if (durPrice !== null) return durPrice;

  if (durationHours !== 1) {
    const oneHrPrice = resolveShuttlePrice(
      rules.filter((r) => r.durationHours === 1),
      membersCount,
      durationHours,
    );
    if (oneHrPrice !== null) return oneHrPrice;
  }

  return Math.round(turf.defaultHourlyRate * durationHours);
}

function toFsVal(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v)
      ? { integerValue: String(v) }
      : { doubleValue: v };
  }
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsVal) } };
  if (typeof v === 'object') {
    const fields: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (val !== undefined) fields[k] = toFsVal(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function fromFsVal(v: Record<string, any>): unknown {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    const arr = (v.arrayValue?.values as any[]) || [];
    return arr.map((item) => fromFsVal(item));
  }
  if ('mapValue' in v) {
    return fromFsFields(v.mapValue?.fields || {});
  }
  return null;
}

function fromFsFields(fields: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, val] of Object.entries(fields || {})) {
    if (val && typeof val === 'object') out[k] = fromFsVal(val);
  }
  return out;
}

@Injectable()
export class TurfSyncService {
  constructor(private readonly fb: FirebaseProvider) {}

  private get firestoreRestBase(): string {
    return `https://firestore.googleapis.com/v1/projects/${this.fb.config.projectId}/databases/(default)/documents`;
  }

  private parseTurfDoc(raw: Record<string, any>, id: string): SyncTurf {
    let base = raw;
    if (
      typeof raw.payloadJson === 'string' &&
      raw.payloadJson.trim().startsWith('{')
    ) {
      try {
        base = { ...JSON.parse(raw.payloadJson), ...raw };
      } catch {}
    }
    return {
      ...base,
      id: String(base.id || id),
      slug: String(base.slug || base.id || id),
      name: String(base.name || 'Turf Arena'),
      sport: String(base.sport || 'Football'),
      ...(base.ownerId ? { ownerId: String(base.ownerId) } : {}),
      ...(base.ownerEmail ? { ownerEmail: String(base.ownerEmail) } : {}),
      location: base.location || {
        address: String(base.address || ''),
        area: String(base.area || 'Madurai'),
        city: String(base.city || 'Madurai'),
        state: 'Tamil Nadu',
        lat: 9.9252,
        lng: 78.1198,
        googleMapsUrl: 'https://maps.google.com/?q=9.9252,78.1198',
      },
      description: String(base.description || ''),
      images:
        Array.isArray(base.images) && base.images.length > 0
          ? base.images
          : ['/images/arena.jpg'],
      operatingHours: base.operatingHours || {
        openHour: Number(base.openHour ?? 6),
        closeHour: Number(base.closeHour ?? 23),
      },
      defaultHourlyRate: Number(base.defaultHourlyRate ?? 1000),
      facilities: Array.isArray(base.facilities) ? base.facilities : [],
      pricingRules: Array.isArray(base.pricingRules) ? base.pricingRules : [],
    };
  }

  private async readCollection(name: string): Promise<Array<Record<string, any>>> {
    if (this.fb.hasCredentials) {
      try {
        const snap = await this.fb.db.collection(name).get();
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch {
        // fallback to REST if Admin SDK call fails
      }
    }
    const res = await fetch(`${this.firestoreRestBase}/${name}`);
    if (!res.ok) return [];
    const json = (await res.json()) as { documents?: Array<{ name: string; fields?: Record<string, any> }> };
    return (json.documents || []).map((d) => {
      const id = d.name.split('/').pop() || '';
      return { id, ...fromFsFields(d.fields || {}) };
    });
  }

  private async writeDoc(col: string, id: string, data: Record<string, unknown>) {
    if (this.fb.hasCredentials) {
      try {
        await this.fb.db.collection(col).doc(id).set(data, { merge: true });
        return;
      } catch {}
    }
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) fields[k] = toFsVal(v);
    }
    const res = await fetch(
      `${this.firestoreRestBase}/${col}/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      },
    );
    if (!res.ok) {
      throw new BadRequestException(`Firestore write failed (${res.status})`);
    }
  }

  private async removeDoc(col: string, id: string) {
    if (this.fb.hasCredentials) {
      try {
        await this.fb.db.collection(col).doc(id).delete();
        return;
      } catch {}
    }
    await fetch(`${this.firestoreRestBase}/${col}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async getState(ownerFilter?: {
    ownerId?: string;
    ownerEmail?: string;
  }): Promise<TurfDatabaseState> {
    const [rawTurfs, rawLeaves, rawBlocks, rawBookings, rawTeams] =
      await Promise.all([
        this.readCollection('turfs'),
        this.readCollection('leaves'),
        this.readCollection('blockedSlots'),
        this.readCollection('bookings'),
        this.readCollection('teams'),
      ]);

    const allTurfs = rawTurfs.map((t) => this.parseTurfDoc(t, String(t.id)));
    const allLeaves = rawLeaves.map((l) => ({
      turfId: String(l.turfId || ''),
      dateStr: String(l.dateStr || ''),
      reason: l.reason ? String(l.reason) : undefined,
    }));
    const allBlocked = rawBlocks.map((b) => ({
      turfId: String(b.turfId || ''),
      dateStr: String(b.dateStr || ''),
      hour: Number(b.hour ?? 0),
      reason: b.reason ? String(b.reason) : undefined,
    }));
    const allBookings = rawBookings
      .map((b) => b as TurfBooking)
      .filter(
        (b) =>
          !(
            String(b.id || '').startsWith('TA-') &&
            Number(b.totalPriceRupees || 0) === 0 &&
            !String(b.dateStr || '').trim() &&
            !String(b.startTime || '').trim()
          ),
      )
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const allTeams = rawTeams.map((t) => t as RegisteredTeam);

    const ownerId = ownerFilter?.ownerId?.trim();
    const ownerEmail = ownerFilter?.ownerEmail?.trim().toLowerCase();
    if (!ownerId && !ownerEmail) {
      return {
        turfs: allTurfs,
        leaves: allLeaves,
        blockedSlots: allBlocked,
        bookings: allBookings,
        teams: allTeams,
      };
    }

    const turfs = allTurfs.filter((t) => {
      const idMatch =
        Boolean(ownerId) && Boolean(t.ownerId) && t.ownerId === ownerId;
      const emailMatch =
        Boolean(ownerEmail) &&
        Boolean(t.ownerEmail) &&
        t.ownerEmail!.trim().toLowerCase() === ownerEmail;
      return idMatch || emailMatch;
    });
    const ownedIds = new Set(turfs.map((t) => t.id));

    return {
      turfs,
      leaves: allLeaves.filter((l) => ownedIds.has(l.turfId)),
      blockedSlots: allBlocked.filter((b) => ownedIds.has(b.turfId)),
      bookings: allBookings.filter((b) => ownedIds.has(b.turfId)),
      teams: allTeams.filter(
        (t) => Boolean(t.preferredTurfId) && ownedIds.has(t.preferredTurfId!),
      ),
    };
  }

  async handleAction(action: string, payload: Record<string, any>) {
    const db = await this.getState();

    switch (action) {
      case 'CREATE_TURF': {
        const turf = payload?.turf as SyncTurf;
        if (!turf || !turf.name) {
          throw new BadRequestException('Invalid turf payload');
        }
        const id = turf.id || `turf-${Date.now()}`;
        const ownerId =
          (turf.ownerId || payload?.ownerId || '').toString().trim() || undefined;
        const ownerEmail =
          (turf.ownerEmail || payload?.ownerEmail || '').toString().trim() ||
          undefined;
        const saved: SyncTurf = {
          ...turf,
          id,
          ...(ownerId ? { ownerId } : {}),
          ...(ownerEmail ? { ownerEmail } : {}),
          slug:
            turf.slug ||
            turf.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, ''),
          pricingRules: turf.pricingRules || [],
        };
        await this.writeDoc('turfs', id, {
          ...saved,
          ...(ownerId ? { ownerId } : {}),
          ...(ownerEmail ? { ownerEmail } : {}),
          area: saved.location?.area || '',
          city: saved.location?.city || '',
          address: saved.location?.address || '',
          openHour: saved.operatingHours?.openHour ?? 6,
          closeHour: saved.operatingHours?.closeHour ?? 23,
          payloadJson: JSON.stringify(saved),
          updatedAt: new Date().toISOString(),
        });
        return { success: true, turf: saved };
      }

      case 'UPDATE_TURF': {
        const { turfId, updates } = payload;
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) throw new NotFoundException('Turf not found');
        const updated: SyncTurf = {
          ...existing,
          ...updates,
          ownerId: updates?.ownerId || existing.ownerId,
          ownerEmail: updates?.ownerEmail || existing.ownerEmail,
        };
        await this.writeDoc('turfs', updated.id, {
          ...updated,
          area: updated.location?.area || '',
          city: updated.location?.city || '',
          address: updated.location?.address || '',
          openHour: updated.operatingHours?.openHour ?? 6,
          closeHour: updated.operatingHours?.closeHour ?? 23,
          payloadJson: JSON.stringify(updated),
          updatedAt: new Date().toISOString(),
        });
        return { success: true, turf: updated };
      }

      case 'ADD_PRICING_RULE': {
        const { turfId, durationHours, membersCount, priceRupees } = payload;
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) throw new NotFoundException('Turf not found');
        const rules = [...(existing.pricingRules || [])];
        const idx = rules.findIndex(
          (r) =>
            r.durationHours === Number(durationHours) &&
            r.membersCount === Number(membersCount),
        );
        const newRule: PricingRule = {
          id: idx !== -1 ? rules[idx]!.id : `pr-${Date.now()}`,
          durationHours: Number(durationHours),
          membersCount: Number(membersCount),
          priceRupees: Number(priceRupees),
        };
        if (idx !== -1) rules[idx] = newRule;
        else rules.push(newRule);
        const updated = { ...existing, pricingRules: rules };
        await this.writeDoc('turfs', updated.id, {
          ...updated,
          payloadJson: JSON.stringify(updated),
          updatedAt: new Date().toISOString(),
        });
        return { success: true, rule: newRule };
      }

      case 'DELETE_PRICING_RULE': {
        const { turfId, ruleId } = payload;
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) throw new NotFoundException('Turf not found');
        const updated = {
          ...existing,
          pricingRules: existing.pricingRules.filter((r) => r.id !== ruleId),
        };
        await this.writeDoc('turfs', updated.id, {
          ...updated,
          payloadJson: JSON.stringify(updated),
          updatedAt: new Date().toISOString(),
        });
        return { success: true };
      }

      case 'SET_LEAVE': {
        const { turfId, dateStr, isLeave, reason } = payload;
        const docId = `${turfId}__${dateStr}`;
        if (isLeave) {
          await this.writeDoc('leaves', docId, {
            id: docId,
            turfId,
            dateStr,
            reason: reason || 'Turf Closed / Owner Leave',
          });
        } else {
          await this.removeDoc('leaves', docId);
        }
        return { success: true };
      }

      case 'TOGGLE_SLOT_BLOCK': {
        const { turfId, dateStr, hour, reason } = payload;
        const hNum = Number(hour);
        const docId = `${turfId}__${dateStr}__${hNum}`;
        const exists = db.blockedSlots.some(
          (b) => b.turfId === turfId && b.dateStr === dateStr && b.hour === hNum,
        );
        if (exists) {
          await this.removeDoc('blockedSlots', docId);
        } else {
          await this.writeDoc('blockedSlots', docId, {
            id: docId,
            turfId,
            dateStr,
            hour: hNum,
            reason: reason || 'Turf Maintenance / Slot Off',
          });
        }
        return { success: true };
      }

      case 'CREATE_BOOKING': {
        const {
          turfId,
          dateStr,
          startHour,
          durationHours,
          membersCount,
          customerName,
          customerPhone,
          customerTeam,
          notes,
          totalPriceRupees: customTotalPrice,
        } = payload;
        const turf = db.turfs.find((t) => t.id === turfId);
        if (!turf) throw new NotFoundException('Turf not found');

        const startH = Number(startHour);
        const durH = Number(durationHours);
        const endH = startH + durH;

        const isLeave = db.leaves.some(
          (l) => l.turfId === turfId && l.dateStr === dateStr,
        );
        if (isLeave) {
          return {
            success: false,
            error: 'Turf is closed for leave/holiday on this date',
          };
        }

        for (let h = startH; h < endH; h++) {
          const blocked = db.blockedSlots.find(
            (b) => b.turfId === turfId && b.dateStr === dateStr && b.hour === h,
          );
          if (blocked) {
            return {
              success: false,
              error: `Slot ${formatHour(h)} is blocked (${blocked.reason || 'Maintenance'})`,
            };
          }
          const booked = db.bookings.find(
            (b) =>
              b.turfId === turfId &&
              b.dateStr === dateStr &&
              b.status !== 'Cancelled' &&
              b.status !== 'Rejected' &&
              h >= b.startHour &&
              h < b.endHour,
          );
          if (booked) {
            return {
              success: false,
              error: `Slot ${formatHour(h)} is already booked by ${booked.customerName}`,
            };
          }
        }

        const price =
          typeof customTotalPrice === 'number' && customTotalPrice > 0
            ? customTotalPrice
            : calculateDynamicPrice(turf, durH, Number(membersCount || 4));

        const booking: TurfBooking = {
          id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
          turfId,
          turfName: turf.name,
          turfLocation: `${turf.location.area}, ${turf.location.city}`,
          dateStr,
          startTime: formatHour(startH),
          endTime: formatHour(endH),
          startHour: startH,
          endHour: endH,
          durationHours: durH,
          membersCount: Number(membersCount || 4),
          totalPriceRupees: price,
          status: 'Confirmed',
          customerName: customerName || 'Player',
          customerPhone: customerPhone || '+91 00000 00000',
          customerTeam: customerTeam || 'Independent Squad',
          notes: notes || '',
          createdAt: new Date().toISOString(),
        };

        await this.writeDoc('bookings', booking.id, booking as unknown as Record<string, unknown>);
        return { success: true, booking };
      }

      case 'UPDATE_BOOKING_STATUS': {
        const { bookingId, status } = payload;
        const existing = db.bookings.find((b) => b.id === bookingId);
        if (!existing) throw new NotFoundException('Booking not found');
        await this.writeDoc('bookings', bookingId, {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        });
        return { success: true };
      }

      case 'SAVE_TEAM': {
        const {
          id,
          name,
          captain,
          phone,
          sport,
          preferredTurfId,
          tier,
          avatarBg,
          notes,
        } = payload;
        if (!captain || !String(captain).trim()) {
          throw new BadRequestException('Captain name is required');
        }
        const teamId = id || `team-${Date.now()}`;
        const team: RegisteredTeam = {
          id: teamId,
          name: String(name || `${captain} Squad`).trim(),
          captain: String(captain).trim(),
          phone: String(phone || '+91 90000 00000').trim(),
          sport: String(sport || 'Football'),
          preferredTurfId: preferredTurfId || undefined,
          tier: tier || 'REGULAR',
          avatarBg: avatarBg || '#355A48',
          notes: notes ? String(notes) : '',
          createdAt: new Date().toISOString(),
        };
        await this.writeDoc('teams', teamId, team as unknown as Record<string, unknown>);
        return { success: true, team };
      }

      case 'DELETE_TEAM': {
        const { teamId } = payload;
        await this.removeDoc('teams', String(teamId));
        return { success: true };
      }

      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }
}
