// Plural forms for any language: p(n, { one: 'Nacht', other: 'Nächte' }).
// Categories follow CLDR (zero, one, two, few, many, other); missing ones fall back to `other`.
export const plural = (locale) => {
  const rules = new Intl.PluralRules(locale);
  return (n, forms) => forms[rules.select(n)] ?? forms.other;
};
