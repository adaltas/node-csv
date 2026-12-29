// Equivalent of `util.types.isDate`, also available in the browser build.
// Unlike `instanceof Date`, it recognizes dates created in another realm (an
// iframe, a `vm` context, a Jest test) and rejects objects only inheriting
// from `Date.prototype`. `Date.prototype.getTime` throws unless `value` holds a
// date, the preliminary tests avoid throwing for every other value.
const is_date = function (value) {
  if (
    !(value instanceof Date) &&
    Object.prototype.toString.call(value) !== "[object Date]"
  ) {
    return false;
  }
  try {
    Date.prototype.getTime.call(value);
    return true;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- The browser build parser requires a catch binding.
  } catch (err) {
    return false;
  }
};

export { is_date };
