export interface Rect { x: number; y: number; width: number; height: number; right: number; bottom: number }

export interface DpElement {
  tag: string;
  id: string;
  classes: string[];
  selector: string;
  name: string;
  text: string;
  innerHTML: string;
  outerHTML: string;
  rect: Rect;
  computed: Record<string, string>;
  inlineStyle: Record<string, string>;
  attributes: Record<string, string>;
  hidden: boolean;
}

export interface LayerNode {
  tag: string;
  id: string;
  classes: string[];
  selector: string;
  name: string;
  rect: Rect;
  childCount: number;
  children: LayerNode[];
  /** local-only editor flags */
  hidden?: boolean;
  locked?: boolean;
}
