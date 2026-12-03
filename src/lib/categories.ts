// First categories of a new catalog. The shop adds or removes categories in the panel afterwards.
export const defaultCategories = [
  "Gram altın", "Sarrafiye grubu", "Bilezik", "Bileklik", "Kelepçe", "Küpe", "Kolye", "Yüzük", "Setler",
];

/** Filter tabs: the empty string stands for "Tümü" and always comes first. */
export function categoryTabs(categories: string[]) {
  return ["", ...categories];
}

/** Value of the "new category" choice in the panel's product form. */
export const newCategoryOption = "__yeni__";
