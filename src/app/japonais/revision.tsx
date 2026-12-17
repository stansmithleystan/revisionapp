import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, JA } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={JA}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
