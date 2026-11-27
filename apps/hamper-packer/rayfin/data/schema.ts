import { AppMarker } from './AppMarker.js';
import { Group } from './Group.js';
import { Hamper } from './Hamper.js';
import { Item } from './Item.js';
import { Line } from './Line.js';
import { Person } from './Person.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Hamper: Hamper;
  Item: Item;
  Line: Line;
  Group: Group;
};

export const schema = [Person, AppMarker, Hamper, Item, Line, Group];
