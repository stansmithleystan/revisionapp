import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, PL } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={PL}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
