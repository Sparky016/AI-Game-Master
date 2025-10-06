export interface Character {
  id: string;
  userId: string;
  name: string;
  class: CharacterClass;
  triggerToken: string;
  loraModelPath: string;
  createdAt: Date;
}

export interface CharacterClass {
  id: string;
  name: string;
  description: string;
  defaultLoraModel: string;
}