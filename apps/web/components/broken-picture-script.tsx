/**
 * Marks a picture that fails before React listens, and one that loads.
 *
 * `deferred-images` marks one `data-broken`, and the stylesheet hides it. On a slow start that comes seconds late, and
 * Safari draws its question mark meanwhile. This listens from the head on, in the capture phase because neither event
 * bubbles, and takes the mark away from a picture that loads after all: `deferred-images` tries some a second time.
 *
 * One that has loaded is marked `data-loaded`: the initial behind an icon goes then, which its see-through parts would
 * show.
 */
const SOURCE = `(function(){var f=function(e){var i=e.target;if(i.tagName=='IMG'){i.toggleAttribute('data-broken',e.type=='error');i.toggleAttribute('data-loaded',e.type=='load')}};document.addEventListener('error',f,true);document.addEventListener('load',f,true)})()`

export function BrokenPictureScript() {
  return <script id='altshelf-broken-pictures' dangerouslySetInnerHTML={{ __html: SOURCE }} />
}
