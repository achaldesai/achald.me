// CloudFront Function, run on every request before the cache lookup.
// The export writes /resume as resume.html, so page URLs need the extension added.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  if (uri !== "/" && uri.endsWith("/")) {
    // Rebuild the path with one leading slash, so it can't point to another site.
    var path = "/" + uri.replace(/^[/\\]+|\/+$/g, "");
    return {
      statusCode: 308,
      statusDescription: "Permanent Redirect",
      headers: { location: { value: path } },
    };
  }

  var lastSegment = uri.slice(uri.lastIndexOf("/") + 1);
  if (lastSegment && !lastSegment.includes(".")) {
    request.uri = uri + ".html";
  }
  return request;
}
