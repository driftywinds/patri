export async function shareLink(url, title, browser = navigator) {
  try {
    if (browser.share) {
      await browser.share({ title, url });
      return '';
    }
    await browser.clipboard.writeText(url);
    return 'copied';
  } catch (error) {
    return browser.share && error?.name === 'AbortError' ? '' : 'manual';
  }
}
