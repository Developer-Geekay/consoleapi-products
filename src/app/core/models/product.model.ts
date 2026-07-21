export interface ProductData {
  _id?: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  status: string;
  iconSvg?: string;
  iconPath?: string;
  tags: string[];
  keywords?: string[];
  platformMeta: string;
  link: string;
  linkText: string;
  cardStyleClass: string;
  isFeatured?: boolean;
  order?: number;
}

export interface Counts {
  all: number;
  extension: number;
  cloud: number;
  ai: number;
}

export interface PrincipleData {
  title: string;
  description: string;
  iconSvg?: string;
  iconColor?: string;
}
