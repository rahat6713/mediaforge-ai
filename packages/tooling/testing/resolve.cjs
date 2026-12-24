// Prefer actual JS and package exports. Only fall back for relative NodeNext source imports.
module.exports = (request, options) => {
  try {
    return options.defaultResolver(request, options);
  } catch (error) {
    if (!/^\.{1,2}\/.*\.js$/.test(request)) throw error;
    return options.defaultResolver(request.slice(0, -3) + ".ts", options);
  }
};
