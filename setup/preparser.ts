export default function () {
  let isFirstSlide = true
  let fileHideChords: boolean | undefined

  return [
    {
      name: 'inherit-hide-chords',
      transformRawLines() {
        isFirstSlide = true
        fileHideChords = undefined
      },
      transformSlide(_content: string, frontmatter: Record<string, any>) {
        if (isFirstSlide) {
          isFirstSlide = false
          if (!frontmatter.src && typeof frontmatter.hideChords === 'boolean') {
            fileHideChords = frontmatter.hideChords
          }
          return
        }

        if (!frontmatter.src && frontmatter.hideChords === undefined && fileHideChords !== undefined) {
          frontmatter.hideChords = fileHideChords
        }
      },
    },
  ]
}
