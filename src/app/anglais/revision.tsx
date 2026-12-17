import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, EN } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={EN}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
