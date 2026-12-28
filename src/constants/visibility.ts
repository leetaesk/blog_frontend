export const visibilityLabels = {
  public: '전체 공개',
  friends: '친구 공개',
  private: '비공개',
} as const;
export type Visibility = keyof typeof visibilityLabels;
export const visibilityOptions = Object.keys(visibilityLabels) as Visibility[];
