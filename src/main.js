cloud.boot(() => {
  installSamples();
  new ResizeObserver(defaultView).observe(paper);
  home();

  if (location.hash === "#uml" && current()) {
    openStudio();
    uml();
  }
});
