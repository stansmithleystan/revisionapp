import { LangKana } from '../../components/lang/LangKana';
import { CourseContext, JA } from '../../lib/course';

export default function Kana() {
  return (
    <CourseContext.Provider value={JA}>
      <LangKana />
    </CourseContext.Provider>
  );
}
