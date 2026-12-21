/**
 * 글자를 클립보드에 복사한다. 성공하면 true, 못 하면 false다. 누름·클릭 처리 안에서만
 * 부른다(브라우저가 사용자 동작을 요구한다).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API가 없거나 막힌 브라우저(일부 앱의 웹뷰)에서는 예전 방식으로 복사한다.
    return copyWithSelection(text);
  }
}

function copyWithSelection(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  // 키보드가 올라오거나 화면이 움직이지 않게 한다.
  field.readOnly = true;
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.opacity = "0";

  const focused = document.activeElement;
  document.body.append(field);
  field.select();
  // iOS는 select()만으로 선택되지 않을 때가 있다.
  field.setSelectionRange(0, text.length);
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}
