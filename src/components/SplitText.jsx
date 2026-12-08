import { Fragment, memo } from 'react'

/**
 * Renders text as words and characters for GSAP to animate ([data-char]).
 * Screen readers get the plain sentence; the split copy is hidden from them.
 * "\n" starts a new line. `mask` clips each word so characters can rise into view.
 * `cjk` skips word grouping, so Japanese text can break between any two characters.
 */
function SplitText({ text, as: Tag = 'span', className, mask = false, cjk = false, ...rest }) {
  const lines = text.split('\n')
  const wordClass = mask ? 'split-word split-word--mask' : 'split-word'

  if (cjk) {
    const chars = Array.from(lines.join(''))
    return (
      <Tag className={className} {...rest}>
        <span className="sr-only">{lines.join('')}</span>
        <span aria-hidden="true">
          {chars.map((char, i) => (
            <span key={i} className="split-char" data-char="">
              {char}
            </span>
          ))}
        </span>
      </Tag>
    )
  }

  return (
    <Tag className={className} {...rest}>
      <span className="sr-only">{lines.join(' ')}</span>
      <span aria-hidden="true">
        {lines.map((line, li) => (
          <span key={li} className={lines.length > 1 ? 'block' : undefined}>
            {line.split(' ').map((word, wi, words) => (
              <Fragment key={wi}>
                <span className={wordClass}>
                  {Array.from(word).map((char, ci) => (
                    <span key={ci} className="split-char" data-char="">
                      {char}
                    </span>
                  ))}
                </span>
                {wi < words.length - 1 ? ' ' : null}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  )
}

export default memo(SplitText)
