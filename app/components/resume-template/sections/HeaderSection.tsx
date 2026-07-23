import renderContactDetails from "./RenderContactDetailsSection";
import { Text, View } from "@react-pdf/renderer";

function HeaderSection({ styles, common }: { styles: any; common: any }) {
  const showJobTitle = common?.showJobTitle !== false;
  const jobTitle = common?.jobTitle;

  return (
    <View>
      <Text style={styles.headerName}>{common?.name || "Your Name"}</Text>
      {showJobTitle && jobTitle ? (
        <Text style={styles.headerJobTitle}>{jobTitle}</Text>
      ) : null}
      {renderContactDetails({ common, styles })}
    </View>
  );
}

export default HeaderSection;
