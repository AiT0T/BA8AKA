declare module "rss" {
  export interface RSSFeedOptions {
    title: string;
    description?: string;
    feed_url: string;
    site_url: string;
    language?: string;
    generator?: string;
    pubDate?: Date | string;
  }

  export interface RSSItemOptions {
    title: string;
    description: string;
    url: string;
    guid?: string;
    date: Date | string;
    categories?: string[];
    author?: string;
  }

  export default class RSS {
    constructor(options: RSSFeedOptions);
    item(options: RSSItemOptions): this;
    xml(options?: { indent?: boolean | string }): string;
  }
}
