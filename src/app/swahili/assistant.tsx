import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, SW } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={SW}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
