import { checkDescriptor, type DescriptorCheck, type FeedDescriptor } from 'feedgrab';
import { nextFeedName } from '../sites/feed-name';
import { withIgnore } from '../sites/links';
import { defaultReference } from '../sites/structure';

/** A feed being edited in the Grab panel. */
export interface Draft {
  descriptor: FeedDescriptor;
  accepted: boolean;
  reference: number;
  /** The name the user or the saved site gave it; unset, it is named after the page. */
  named?: string;
  /** The name it has on the saved site. */
  was?: string;
  /** Structure suggested once when the content step first shows the feed. */
  shaped?: boolean;
}

/**
 * The feeds of a Grab session, in the order the panel lists them, and what each finds on the page.
 * A feed is read once per descriptor until `forget()`, since one command asks for its items for the
 * list, the content step, the outlines and the images.
 */
export class Drafts {
  private byId = new Map<string, Draft>();
  private order: string[] = [];
  private checks = new Map<FeedDescriptor, { ignore: string[]; check: DescriptorCheck }>();

  constructor(
    private doc: Document,
    private url: string,
    /** Query parameters the site ignores now. */
    private ignore: () => string[],
  ) {}

  /** The page may have changed since: read the feeds again when asked. */
  forget(): void {
    this.checks.clear();
  }

  check(d: FeedDescriptor): DescriptorCheck {
    const ignore = this.ignore();
    const known = this.checks.get(d);
    if (known?.ignore === ignore) return known.check;
    const check = checkDescriptor(this.doc, withIgnore(d, ignore), { baseUrl: this.url });
    this.checks.set(d, { ignore, check });
    return check;
  }

  elements(d: FeedDescriptor): Element[] {
    return this.check(d).items.map((i) => i.element);
  }

  get(id: string | undefined): Draft | undefined {
    return id === undefined ? undefined : this.byId.get(id);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  /** Every draft with its id, in order. */
  all(): [id: string, draft: Draft][] {
    return this.order.map((id) => [id, this.byId.get(id) as Draft]);
  }

  accepted(): [id: string, draft: Draft][] {
    return this.all().filter(([, d]) => d.accepted);
  }

  /** Adds a feed unless it is there already. */
  add(d: FeedDescriptor, accepted: boolean): void {
    if (this.byId.has(d.id)) return;
    this.byId.set(d.id, {
      descriptor: d,
      accepted,
      reference: defaultReference(this.elements(d), d.structure),
      ...(d.name && { named: d.name, was: d.name }),
    });
    this.order.push(d.id);
  }

  /** Puts a feed with other selectors (and so another id) in the place of `id`. */
  replace(id: string, draft: Draft): void {
    this.byId.delete(id);
    this.order[this.order.indexOf(id)] = draft.descriptor.id;
    this.byId.set(draft.descriptor.id, draft);
  }

  /**
   * Names every feed: as given while no other feed of the site (`others`) has it, else after the
   * page (`path`).
   */
  nameAll(path: string, others: Set<string>): void {
    const drafts = this.all().map(([, d]) => d);
    const given = drafts.map((d) => (d.named && !others.has(d.named) ? d.named : undefined));
    const taken = new Set([...others, ...given.filter((n) => n !== undefined)]);
    drafts.forEach((d, i) => {
      const name = given[i] ?? nextFeedName(path, taken);
      taken.add(name);
      if (d.descriptor.name === name) return;
      const read = this.checks.get(d.descriptor);
      d.descriptor = { ...d.descriptor, name };
      // A name changes nothing about what the feed finds.
      if (read) this.checks.set(d.descriptor, read);
    });
  }

  /** Names a feed; an empty name gives it the page's. Throws when another feed has the name. */
  rename(draft: Draft, text: string, others: Set<string>): void {
    const name = text.trim();
    if (
      name &&
      (others.has(name) || [...this.byId.values()].some((o) => o !== draft && o.named === name))
    )
      throw new Error(`This site already has a feed named ${name}.`);
    draft.named = name || undefined;
  }
}
